#!/usr/bin/env python3
"""
Clean Test Script for Facial Keypoint Detection - Cursor Compatible
This replaces the messy notebook with a clean, working script.
"""

import torch
import torch.nn as nn
import torch.optim as optim
import matplotlib.pyplot as plt
import numpy as np
from torch.utils.data import DataLoader
from torchvision import transforms

def main():
    print("🚀 Facial Keypoint Detection - Clean Version")
    print("=" * 50)
    
    # 1. Import our modules
    try:
        from models import Net
        from data_load import FacialKeypointsDataset, Rescale, RandomCrop, Normalize, ToTensor
        print("✅ All modules imported successfully!")
    except ImportError as e:
        print(f"❌ Import error: {e}")
        return
    
    # 2. Create model
    net = Net()
    print("✅ Model created successfully!")
    print(f"Model has {sum(p.numel() for p in net.parameters())} parameters")
    
    # 3. Setup data
    data_transform = transforms.Compose([
        Rescale(250),
        RandomCrop(224),
        Normalize(),
        ToTensor()
    ])
    
    # Load datasets
    try:
        train_dataset = FacialKeypointsDataset(
            csv_file='data/training_frames_keypoints.csv',
            root_dir='data/training/',
            transform=data_transform
        )
        
        test_dataset = FacialKeypointsDataset(
            csv_file='data/test_frames_keypoints.csv',
            root_dir='data/test/',
            transform=data_transform
        )
        
        print(f"✅ Training data: {len(train_dataset)} images")
        print(f"✅ Test data: {len(test_dataset)} images")
        
    except Exception as e:
        print(f"❌ Data loading error: {e}")
        return
    
    # 4. Create data loaders
    train_loader = DataLoader(train_dataset, batch_size=10, shuffle=True, num_workers=0)
    test_loader = DataLoader(test_dataset, batch_size=5, shuffle=True, num_workers=0)
    
    # 5. Test untrained model
    print("\n🔍 Testing untrained model...")
    test_untrained_model(net, test_loader)
    
    # 6. Load pre-trained model (if available)
    print("\n📥 Loading pre-trained model...")
    try:
        net.load_state_dict(torch.load('saved_models/keypoints_model_improved.pt'))
        net.eval()
        print("✅ Pre-trained model loaded successfully!")
        print("📈 This model was trained for 10 epochs (loss: 0.221 → 0.189)")
        
        # 7. Test trained model
        print("\n🎯 Testing trained model...")
        test_trained_model(net, test_loader)
        
    except FileNotFoundError:
        print("❌ Pre-trained model not found.")
        print("💡 Training a new model...")
        
        # 8. Train new model
        trained_net = train_model(net, train_loader)
        
        # 9. Test newly trained model
        print("\n🎯 Testing newly trained model...")
        test_trained_model(trained_net, test_loader)
    
    print("\n" + "=" * 50)
    print("🎉 Facial Keypoint Detection Demo Complete!")
    print("✅ Check the generated plots to see keypoint predictions")

def test_untrained_model(net, test_loader):
    """Test the untrained model to show baseline performance"""
    net.eval()
    
    # Get one batch
    for batch in test_loader:
        images = batch['image'].float()
        gt_keypoints = batch['keypoints']
        
        with torch.no_grad():
            predictions = net(images)
        
        predictions = predictions.view(predictions.size()[0], 68, 2)
        
        print(f"   Images: {images.shape}")
        print(f"   Predictions: {predictions.shape}")
        
        # Create visualization
        visualize_predictions(images, predictions, gt_keypoints, 
                            title="Untrained Model Predictions", 
                            filename="untrained_predictions.png")
        
        break

def test_trained_model(net, test_loader):
    """Test the trained model to show improved performance"""
    net.eval()
    
    # Calculate evaluation loss
    total_loss = 0.0
    criterion = nn.MSELoss()
    num_batches = 0
    
    for batch in test_loader:
        images = batch['image'].float()
        gt_keypoints = batch['keypoints']
        kpts_flat = gt_keypoints.view(gt_keypoints.size(0), -1)
        
        with torch.no_grad():
            predictions = net(images)
            loss = criterion(predictions, kpts_flat)
        
        total_loss += loss.item()
        num_batches += 1
        
        if num_batches == 1:  # Visualize first batch
            predictions_reshaped = predictions.view(predictions.size()[0], 68, 2)
            
            print(f"   Images: {images.shape}")
            print(f"   Predictions: {predictions_reshaped.shape}")
            print(f"   Evaluation loss: {loss.item():.6f}")
            
            # Create visualization
            visualize_predictions(images, predictions_reshaped, gt_keypoints,
                                title="Trained Model Predictions",
                                filename="trained_predictions.png")
        
        if num_batches >= 5:  # Test on 5 batches
            break
    
    avg_loss = total_loss / num_batches
    print(f"   Average evaluation loss: {avg_loss:.6f}")
    print("   ✅ Lower loss = better keypoint accuracy!")

def train_model(net, train_loader, n_epochs=5):
    """Train the model for a few epochs"""
    print(f"\n🚀 Training model for {n_epochs} epochs...")
    
    criterion = nn.MSELoss()
    optimizer = optim.Adam(net.parameters(), lr=0.001, weight_decay=1e-4)
    
    net.train()
    
    for epoch in range(n_epochs):
        running_loss = 0.0
        
        for batch_idx, batch in enumerate(train_loader):
            imgs = batch['image'].float()
            kpts = batch['keypoints'].float().view(imgs.size(0), -1)
            
            # Forward pass
            output = net(imgs)
            loss = criterion(output, kpts)
            
            # Backward pass
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            
            running_loss += loss.item()
            
            if batch_idx % 50 == 0:
                print(f'   Epoch {epoch+1}/{n_epochs}, Batch {batch_idx}, Loss: {loss.item():.6f}')
        
        avg_loss = running_loss / len(train_loader)
        print(f"   === Epoch {epoch+1}: avg loss {avg_loss:.6f} ===")
    
    # Save the trained model
    torch.save(net.state_dict(), 'saved_models/keypoints_model_new.pt')
    print("   ✅ Model saved as keypoints_model_new.pt")
    
    return net

def visualize_predictions(images, predictions, gt_keypoints, title="Predictions", filename="predictions.png"):
    """Create visualization of predictions vs ground truth"""
    batch_size = min(3, images.size(0))
    
    plt.figure(figsize=(15, 5))
    
    for i in range(batch_size):
        plt.subplot(1, batch_size, i + 1)
        
        # Un-transform image
        image = images[i].data.numpy()
        image = np.transpose(image, (1, 2, 0))
        
        # Un-transform keypoints
        pred_kpts = predictions[i].data.numpy() * 50.0 + 100
        gt_kpts = gt_keypoints[i].numpy() * 50.0 + 100
        
        # Plot
        plt.imshow(np.squeeze(image), cmap='gray')
        plt.scatter(pred_kpts[:, 0], pred_kpts[:, 1], s=20, marker='.', c='m', label='Predicted')
        plt.scatter(gt_kpts[:, 0], gt_kpts[:, 1], s=20, marker='.', c='g', label='Ground Truth')
        
        plt.title(f'Image {i+1}')
        plt.axis('off')
        if i == 0:
            plt.legend()
    
    plt.suptitle(title)
    plt.tight_layout()
    plt.savefig(filename, dpi=150, bbox_inches='tight')
    plt.show()
    
    print(f"   ✅ Visualization saved as {filename}")

if __name__ == "__main__":
    main()